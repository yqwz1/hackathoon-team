export function render(list: HTMLElement, name: string) {
  list.querySelector(".name")!.innerHTML = name; // EXPECT manaa.xss.dom-inner-html-assignment
}
