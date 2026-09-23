
// import { Front } from "./../components/frontpage"
import { LoggedUser } from "./../components/loggeduser"
import { Guest } from "./../components/guest"
import { LoginPage } from "./auth/login"
import { RegisterPage } from "./auth/registration"
import { Routes, Route , Navigate} from "react-router-dom" 
import { AuthenticatedUser } from "../components/auth/authenticatedUser"
import { ForgotPasswordPage } from "./auth/forgetPassword"
import { ResetPasswordPage } from "./auth/resetPassword"
import './App.css'

function App() {
  

  return (
    <Routes>
      <Route element={<AuthenticatedUser />}>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<LoggedUser />} />
      </Route>
      <Route path="/share/:shareLink" element={<Guest/>}/>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/registration" element={<RegisterPage/>}/>
      <Route path="/forget-password" element={<ForgotPasswordPage/>}/>
      <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    
    </Routes>

  )
}

export default App
