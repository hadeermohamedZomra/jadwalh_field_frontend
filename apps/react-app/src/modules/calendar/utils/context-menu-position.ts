import type { CellClickEventArgs } from "@syncfusion/ej2-react-schedule";

export interface ContextMenuPosition {
  left: number;
  top: number;
}

export function getContextMenuPosition(args: CellClickEventArgs): ContextMenuPosition {
  const event = (args as { event?: MouseEvent | TouchEvent }).event;
  const element = (args as { element?: HTMLElement }).element;
  let left = element?.getBoundingClientRect().left ?? window.innerWidth / 2;
  let top = element?.getBoundingClientRect().top ?? window.innerHeight / 2;

  if (event && "clientX" in event) {
    left = event.clientX;
    top = event.clientY;
  } else if (event && "changedTouches" in event && event.changedTouches[0]) {
    left = event.changedTouches[0].clientX;
    top = event.changedTouches[0].clientY;
  }

  return {
    left: Math.min(Math.max(left, 12), window.innerWidth - 246),
    top: Math.min(Math.max(top, 12), window.innerHeight - 280),
  };
}
