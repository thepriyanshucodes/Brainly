import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { Front, type Content } from "./front"

export function Guest() {
  const { shareLink } = useParams<{ shareLink: string }>();
  const [content, setContent] = useState<Omit<Content, 'description'>[]>([]);
  const [ownerUsername, setOwnerUsername] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shareLink) return;

    const getSharedBrain = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(`/api/v1/brain/${shareLink}`, {
          method: "GET",
        });
        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Shared brain not found");
          return;
        }

        setContent(Array.isArray(data.content) ? data.content : []);
        setOwnerUsername(data.user);
      } catch (err) {
        console.log("failed to load shared brain", err);
        setError("Failed to load shared brain");
      } finally {
        setIsLoading(false);
      }
    };

    getSharedBrain();
  }, [shareLink]);

  if (!shareLink) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-sm font-medium text-slate-500">Invalid or missing share link.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-sm font-medium text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <Front
      content={content}
      isGuest={true}
      isLoading={isLoading}
      ownerUsername={ownerUsername}
    />
  );
}