export function notify(panel, message) {
  panel.insertAdjacentHTML("afterbegin", "<p class='n'>" + message + "</p>"); // EXPECT manaa.xss.dom-inner-html-assignment
}
