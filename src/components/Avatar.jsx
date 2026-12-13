import { useEffect, useState } from "react";
import { getInitials } from "../lib/stages";

export default function Avatar({ profile, sizeClass = "w-10 h-10" }) {
  const name = profile?.displayName || "Your profile";
  const photoURL = profile?.photoURL || "";
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoURL]);

  if (photoURL && !imgFailed) {
    return (
      <img
        src={photoURL}
        alt=""
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 cm-border border`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full shrink-0 cm-primary-soft cm-on-primary-soft border cm-border flex items-center justify-center font-semibold text-label-md`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
