import { useState } from "react"
import { useNavigate, useOutletContext } from "react-router-dom"
import { Front, type Content, type DashboardContext } from "./front"


export function LoggedUser() {
  const navigate = useNavigate();
  const { initialContent } = useOutletContext<DashboardContext>();
  const [content, setContent] = useState<Omit<Content, 'description'>[]>(initialContent || []);

  const handleAddContent = async (newContent: Omit<Content, 'id'>) => {

    const tempId = -Date.now()

    const restContent = { ...newContent };
    delete (restContent as Partial<typeof newContent>).description;

    const optimisticAdd : Omit<Content, 'description'> = {
      ...restContent,
      id : tempId
    }
    setContent((prev) => [optimisticAdd, ...prev])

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
        setContent((prev) => prev.filter((item) => item.id !== tempId))
        return;
      }

      const itemWithId: Omit<Content, 'description'> = {
        ...restContent,
        id: data.id,
      };

        setContent((prev) =>{
          const exist = prev.some((item) => item.id === tempId)
          if (!exist) return prev
          return prev.map((item) => (item.id === tempId ? itemWithId : item))
        }
        );
    } catch (err) {
      setContent((prev) => prev.filter((item) => item.id !== tempId))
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
      isLoading={false}
      onAddContent={handleAddContent}
      onDeleteContent={handleDelete}
      onToggleVisibility={handleToggleVisibility}
      onLogout={handleLogout}
    />
  );
}