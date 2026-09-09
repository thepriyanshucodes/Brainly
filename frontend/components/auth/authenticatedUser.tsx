import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

export function AuthenticatedUser() {
    const [ user, setUser ] = useState<{id : number, username : string} | null>(null)
    const [loading, setLoading ] = useState(true)

    useEffect(() => {
        
        const fetchAuth_Data = async () => {
            try {

                const response = await fetch("/api/v1/me", {
                    method : "GET",
                    credentials : "include"
                })
                const data = await response.json()

                if(response.ok && data.user){
                    setUser(data.user)
                }else{
                    setUser(null)
                }
            }catch(err) {
                setUser(null)
                console.log("Auth Error : " , err);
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

    return <Outlet context={{user}}/>; 
}