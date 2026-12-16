let boxes = document.querySelectorAll(".box");

boxes.forEach((aBox) => {
  aBox.addEventListener("click", (e) => {
    boxes.forEach((aBox) => {
      aBox.classList.remove("selected");
    });
    e.currentTarget.classList.add("selected");
  });
});
