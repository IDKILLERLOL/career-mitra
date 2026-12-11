/* Throwaway: builds a dashboard that starts from a brand-new, empty profile,
   so the first-run state can be inspected. */
const fs = require("fs");

const source = fs.readFileSync("app/dashboard.html", "utf8");

const seed = `
<script>
  // A brand-new user: only what Google sign-in would give us.
  localStorage.setItem("careermitra:profile", JSON.stringify({
    displayName: "Arjun Mehta",
    email: "arjun@example.com",
    photoURL: "",
    stage: "young-pro",
    subRole: "",
    city: "",
    bio: "",
    skills: [],
    xp: 0,
    streak: 0,
    theme: "light"
  }));
</script>
`;

fs.writeFileSync("app/t-new-user.html", source.replace("</head>", seed + "</head>"));
console.log("wrote app/t-new-user.html");
