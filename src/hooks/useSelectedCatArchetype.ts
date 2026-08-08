import { useEffect, useState } from "react";
import { getCatProfileState, type CatArchetype } from "../services/catProfile";

export function useSelectedCatArchetype() {
  const [catArchetype, setCatArchetype] = useState<CatArchetype>(
    () => getCatProfileState().cat.archetype
  );

  useEffect(() => {
    const handleProfileUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ cat: { archetype: CatArchetype } }>;
      setCatArchetype(customEvent.detail.cat.archetype);
    };

    window.addEventListener("iflow-cat-profile-updated", handleProfileUpdate);
    return () => window.removeEventListener("iflow-cat-profile-updated", handleProfileUpdate);
  }, []);

  return catArchetype;
}
