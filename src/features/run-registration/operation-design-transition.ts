import {
  addOperationGroup,
  type Allocation,
  type OperationDesign,
  type OperationGroup,
} from './operation-design';

export type DesignTransition = { group: OperationGroup } | { group?: never };
export type TransitionChoice = 'COMMON' | 'SKIP' | 'UNASSIGNED';

/** Legacy absence has no recorded intent. Ask before replacing it with an explicit state. */
export function transitionSubjectIds(
  design: OperationDesign | undefined,
  subjectIds: readonly string[],
  appliedSubjectIds: readonly string[],
  transition: DesignTransition,
): string[] {
  return subjectIds.filter((id) => {
    const allocation = design?.allocations[id];
    if (!allocation) return !appliedSubjectIds.includes(id);
    return !transition.group && allocation.state === 'UNASSIGNED';
  });
}

/** No partial conversion is emitted. Existing Skip is never silently reapplied. */
export function transitionOperationDesign(
  design: OperationDesign | undefined,
  subjectIds: readonly string[],
  appliedSubjectIds: readonly string[],
  transition: DesignTransition,
  choices: Readonly<Record<string, TransitionChoice>> = {},
): OperationDesign | null {
  const required = transitionSubjectIds(design, subjectIds, appliedSubjectIds, transition);
  const applicableChoice = transition.group ? 'UNASSIGNED' : 'COMMON';
  if (required.some((id) => choices[id] !== 'SKIP' && choices[id] !== applicableChoice)) return null;
  const allocations = Object.fromEntries(subjectIds.map((id): [string, Allocation] => {
    if (required.includes(id)) return [id, {state: choices[id]}];
    const current = design?.allocations[id] ?? {state: 'COMMON' as const};
    return [id, transition.group ? current : {state: current.state === 'SKIP' ? 'SKIP' : 'COMMON'}];
  }));
  return transition.group
    ? addOperationGroup({...design, mode: design?.mode ?? 'COMMON', groups: design?.groups ?? [], allocations}, transition.group)
    : {mode: 'COMMON', groups: [], allocations};
}
