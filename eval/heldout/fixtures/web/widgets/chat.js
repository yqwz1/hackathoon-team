export function appendMessage(container, author, text) {
  const row = document.createElement("li");
  row.innerHTML = `<b>${author}</b>: ${text}`; // EXPECT manaa.xss.dom-inner-html-assignment
  container.appendChild(row);
}
