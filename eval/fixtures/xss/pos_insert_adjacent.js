function addRow(table, label) {
  table.insertAdjacentHTML("beforeend", `<tr><td>${label}</td></tr>`); // EXPECT manaa.xss.dom-inner-html-assignment
}
