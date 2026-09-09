import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { type Content } from "../front";

export function AuthenticatedUser() {
    const [ user, setUser ] = useState<{id : number, username : string} | null>(null)
    const [ initialContent, setInitialContent ] = useState<Omit<Content, 'description'>[]>([]);
    const [loading, setLoading ] = useState(true)

    useEffect(() => {
        
        const fetchAuth_Data = async () => {
            try {
                const [ meRes, ContentRes ] = await Promise.all([
                    fetch('/api/v1/me', { method : "GET" , credentials : "include"}),
                    fetch('/api/v1/content', { method : "GET", credentials : "include"})
                ])

                const meData = await meRes.json()

                if(meRes.ok && meData.user) {
                    setUser(meData.user)

                    
                    if(ContentRes.ok) {

                        const Content = await ContentRes.json()
                        if(Array.isArray(Content.content)) {
                            setInitialContent([...Content.content].sort((a, b) => Number(b.id) - Number(a.id)))
                        }
                    }
                    return
                }
                setUser(null)
                return
            }catch(err) {
                setUser(null)
                console.log("Auth/Content Fetch Error : " , err);
            }finally{
                setLoading(false)
            }
            
        }
        fetchAuth_Data()    
    },[])

    if(loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f9fbfc]">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if(!user) {
        return <Navigate to={"/login"} replace/>
    }

    return <Outlet context={{user, initialContent}}/>; 
}