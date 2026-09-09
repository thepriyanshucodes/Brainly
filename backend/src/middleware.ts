import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import 'dotenv/config'

export const userMiddleware = function (req:Request, res: Response, next: NextFunction){
    
    const JWT_SECRET = process.env.JWT_SECRET
    if(!JWT_SECRET) return
    const token = req.cookies.token

    if(!token) {
        res.status(401).json({
            message : "Unauthorized - token not found"
        })
        return
    }

    try {
        const decode = jwt.verify(token , JWT_SECRET) as JwtPayload
        req.userId = decode.id
        return next()

    }catch{
        return res.status(403).json({ message : "Invalid or expired token" })
    }




}