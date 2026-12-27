// The page keeps the state of the lessons. A real course would save it for the member.
for (const course of document.querySelectorAll("[data-course]")) {
  const lessons = [...course.querySelectorAll(".jsy-course__lesson")];
  const modules = [...course.querySelectorAll("details")];
  const next = course.querySelector("[data-continue]");
  const finish = course.querySelector("[data-finish]");
  const bar = course.querySelector("progress");
  const name = (lesson) => lesson.querySelector(".jsy-course__name").firstChild.textContent;
  const done = (lesson) => lesson.dataset.jsyState === "done";
  const say = (lesson, words) => {
    lesson.querySelector(".jsy-course__name small").textContent = words;
  };

  // A lesson that opens becomes a link. Its words and its place stay the same.
  function unlock(lesson) {
    if (lesson.dataset.jsyState !== "locked") return lesson;
    const link = document.createElement("a");
    link.className = lesson.className;
    link.href = lesson.dataset.href;
    link.append(...lesson.childNodes);
    lesson.replaceWith(link);
    lessons[lessons.indexOf(lesson)] = link;
    say(link, "Not started");
    return link;
  }

  function count() {
    const total = lessons.filter(done).length;
    course.querySelector("#course-done").textContent = `${total} of ${lessons.length} lessons done`;
    bar.value = total;
    for (const module of modules) {
      const own = lessons.filter((lesson) => module.contains(lesson));
      if (own[0].dataset.jsyState === "locked") continue;
      const time = module.querySelector("summary small").textContent.split(" · ").at(-1);
      module.querySelector("summary small").textContent =
        `${own.filter(done).length} of ${own.length} done · ${time}`;
    }
  }

  finish.addEventListener("click", () => {
    const index = lessons.findIndex((lesson) => lesson.hasAttribute("aria-current"));
    const lesson = lessons[index];
    lesson.removeAttribute("aria-current");
    lesson.dataset.jsyState = "done";
    say(lesson, "Done");
    const following = lessons[index + 1];
    const output = course.querySelector("output");
    if (following) {
      const module = modules.find((item) => item.contains(following));
      if (following.dataset.jsyState === "locked")
        for (const item of lessons.filter((item) => module.contains(item))) unlock(item);
      const current = lessons[index + 1];
      current.setAttribute("aria-current", "step");
      say(current, "Continue here");
      module.open = true;
      next.href = current.href;
      next.textContent = `Continue: ${name(current)}`;
      output.textContent = `${name(lesson)} is done. Next: ${name(current)}.`;
    } else {
      next.href = lessons[0].href;
      next.textContent = "Start again from the first lesson";
      output.textContent = "You have finished the course.";
      next.focus();
      finish.hidden = true;
    }
    count();
  });
  finish.hidden = false;
}
