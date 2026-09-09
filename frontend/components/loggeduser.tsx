import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Front, type Content } from "./front"

/**
 * Page for an authenticated user's own brain. Owns all data-fetching and
 * mutation logic, and hands the results/handlers down to <Front /> as props.
 *
 * Expects the parent layout/route to supply `{ user }` via Outlet context
 * (Front reads it directly for the avatar), e.g. from a protected-route
 * wrapper that has already called GET /api/v1/me.
 */
export function LoggedUser() {
  const navigate = useNavigate();
  const [content, setContent] = useState<Omit<Content, 'description'>[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const getContent = async () => {
      try {
        setIsLoading(true);
        const response = await fetch("/api/v1/content", {
          method: "GET",
          credentials: "include",
        });
        const data = await response.json();
        if (response.ok && Array.isArray(data.content)) {
          
          setContent([...data.content].sort((a, b) => Number(b.id) - Number(a.id)));
        }
      } catch (err) {
        console.log("failed to load content", err);
      } finally {
        setIsLoading(false);
      }
    };
    getContent();
  }, []);

  const handleAddContent = async (newContent: Omit<Content, 'id'>) => {
    try {
      const response = await fetch("/api/v1/content", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newContent),
      });

      const data = await response.json();

      if (!response.ok) {
        console.log("---CONTENT ADD ERROR : ", data.message);
        return;
      }

      const itemWithId: Content = {
        ...newContent,
        id: data.id,
      };

      setContent((prev) => [itemWithId, ...prev]);
    } catch (err) {
      console.log("---CONTENT ADD ERROR : ", err);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {

      const response = await fetch("/api/v1/content", {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ contentId: id }),
      });

      if (!response.ok) return;

      setContent((prev) => prev.filter((item) => String(item.id) !== String(id)));
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const handleToggleVisibility = async (id: string | number, nextState: boolean) => {
    try {
      const response = await fetch(`/api/v1/content/${id}/visibility`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ is_public: nextState }),
      });

      if (!response.ok) return;

      setContent((prev) =>
        prev.map((item) => (String(item.id) === String(id) ? { ...item, is_public: nextState } : item))
      );
    } catch (err) {
      console.error("Visibility update failed:", err);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/v1/logout", {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        navigate("/login");
      }
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <Front
      content={content}
      isGuest={false}
      isLoading={isLoading}
      onAddContent={handleAddContent}
      onDeleteContent={handleDelete}
      onToggleVisibility={handleToggleVisibility}
      onLogout={handleLogout}
    />
  );
}