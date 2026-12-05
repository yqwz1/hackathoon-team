function showToast(msg) {
  const el = document.getElementById("toast");
  el.innerHTML = "<strong>" + msg + "</strong>"; // EXPECT manaa.xss.dom-inner-html-assignment
}
