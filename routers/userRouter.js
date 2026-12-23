import express from "express";
import { createUser, loginUser ,getUserData, updateUserData, changePassword, googleLogin, sendOTP, verifyOTPAndResetPassword} from "../controllers/userController.js";


const userRouter =express.Router();


userRouter.post("/",createUser)
userRouter.post("/login",loginUser)
userRouter.get("/me",getUserData)
userRouter.put("/",updateUserData)
userRouter.put("/password",changePassword)
userRouter.post("/google-login",googleLogin)
userRouter.post("/send-otp",sendOTP)
userRouter.post("/verify-otp",verifyOTPAndResetPassword)

export default userRouter   