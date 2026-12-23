import { useQuery } from "@tanstack/react-query";
import type { CareRecommendationGroup, InsertPetProfile } from "@shared/schema";

interface ProfileData {
  profile: InsertPetProfile & { id: number };
  recommendations: CareRecommendationGroup;
}

export function usePetProfile() {
  return useQuery<ProfileData | null>({
    queryKey: ["/api/pet-profiles"],
    queryFn: async () => {
      const response = await fetch("/api/pet-profiles");
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Failed to fetch profile");
      return response.json();
    },
  });
}
