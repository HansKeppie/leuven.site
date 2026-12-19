// Setting hidden to true again still writes an attribute. Read the actual
// flag so other owners (a closed panel, a new activity) can change it.
export function setHidden(node: HTMLElement, hidden: HTMLElement['hidden']) {
  if (node.hidden !== hidden) node.hidden = hidden;
}
