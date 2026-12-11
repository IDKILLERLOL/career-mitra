/* Throwaway: reports which elements overflow the viewport width. */
const fs = require("fs");

const source = fs.readFileSync("app/dashboard.html", "utf8");

const probe = `
<script>
window.addEventListener("load", function () {
  setTimeout(function () {
    var vw = window.innerWidth;
    var offenders = [];
    document.querySelectorAll("*").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) {
        var id = el.id ? "#" + el.id : "";
        var cls = (el.className && typeof el.className === "string")
          ? "." + el.className.trim().split(/\\s+/).slice(0, 3).join(".")
          : "";
        offenders.push(el.tagName.toLowerCase() + id + cls + "@" + Math.round(r.left) + "-" + Math.round(r.right));
      }
    });
    document.title =
      "VW=" + vw +
      "|DOCW=" + document.documentElement.scrollWidth +
      "|BODYW=" + document.body.scrollWidth +
      "|N=" + offenders.length +
      "|" + offenders.slice(0, 6).join(" ~ ");
  }, 1500);
});
</script>
`;

fs.writeFileSync("app/t-width.html", source.replace("</body>", probe + "</body>"));
console.log("wrote app/t-width.html");
