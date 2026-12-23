import { syncIndexes } from "mongoose";
import User from "../models/user.js";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import dotenv from "dotenv"
import { response, text } from "express";
import axios from "axios";
import OTP from "../models/otp.js";
import nodemailer from "nodemailer";

dotenv.config()

const transpoter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
        user: process.env.GMAIL,
        pass: process.env.GAMIL_APP_PASSWORD
    }
})



export async function createUser(req, res) {

    try {

        const passwordHash = bcrypt.hashSync(req.body.password, 10)
        console.log(passwordHash)



        const newUser = new User(
            {
                email: req.body.email,
                firstname: req.body.firstname,
                lastname: req.body.lastname,
                password: passwordHash
            }
        )

        await newUser.save()

        res.json({
            message: "User Created Successfully"
        })
    } catch (error) {
        res.json(
            {
                message: "error createing user"
            }
        )

    }
}

export async function loginUser(req, res) {
    try {
        const user = await User.findOne({
            email: req.body.email
        })
        console.log(user)

        if (user == null) {
            res.status(404).json({
                message: "User Not Found"
            })
        } else {
            const ispasswordCorrect = bcrypt.compareSync(req.body.password, user.password)

            if (ispasswordCorrect) {

                const payload = {
                    email: user.email,
                    firstname: user.firstname,
                    lastname: user.lastname,
                    isAdmin: user.isAdmin,
                    isBlocked: user.isBlocked,
                    isEmailVerified: user.isEmailverified,
                    image: user.image
                }

                const token = jwt.sign(payload, process.env.JWT_SECRET, {
                    expiresIn: "48h"
                })

                res.json({
                    token: token,
                    isAdmin: user.isAdmin
                })
            } else {
                res.status(401).json({
                    message: "Invalied Password"
                })

            }
        }


    } catch (errror) {
        res.status(504).json({
            message: "error Log in"
        })
    }




}

export async function getUserData(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    } else {
        res.json(req.user)
    }
}

export async function updateUserData(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    } else {
        try {
            await User.findOneAndUpdate(
                { email: req.user.email },
                { firstname: req.body.firstname, lastname: req.body.lastname, image: req.body.image }
            )

            //user existing token contains old informations.But in here we have updated the userdata,so we will genarate anew token with updated information

            const updatedUser = await User.findOne({ email: req.user.email })
            const token = jwt.sign(
                {
                    email: updatedUser.email,
                    firstname: updatedUser.firstname,
                    lastname: updatedUser.lastname,
                    isAdmin: updatedUser.isAdmin,
                    isBlocked: updatedUser.isBlocked,
                    isEmailVerified: updatedUser.isEmailverified,
                    image: updatedUser.image
                },
                process.env.JWT_SECRET,
                { expiresIn: "48h" }

            )
            res.json({
                message: "User Data updated Sussessfully",
                token: token
            })

        } catch (error) {
            console.log(error)
        }
    }
}


export async function changePassword(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    }
    try {
        const hashedPassword = bcrypt.hashSync(req.body.newPassword, 10)
        await User.findOneAndUpdate(
            { email: req.user.email },
            { password: hashedPassword }
        )
        res.json({
            message: "Pasword update Sussessfully"
        })
    } catch (error) {
        console.log("server error")
    }


}


export async function googleLogin(req, res) {

    const accessToken = req.body.token


    try {

        const response = await axios.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        )

        console.log("Google User:", response.data)

        const user = await User.findOne(
            { email: response.data.email }
        )
        if (user == null) {
            //create new account
            const newUser = new User({
                email: response.data.email,
                firstname: response.data.given_name,
                lastname: response.data.family_name,
                password: "google-login",
                isEmailVerified: true,
                image: response.data.picture
            })
            await newUser.save()

            const token = jwt.sign(
                {
                    email: response.data.email,
                    firstname: response.data.given_name,
                    lastname: response.data.family_name,
                    isAdmin: false,
                    isblocked: false,
                    isEmailVerified: true,
                    image: response.data.picture
                },
                process.env.JWT_SECRET,
                { expiresIn: "48h" }

            )
            res.json({
                token: token,
                isAdmin: false
            })


        } else {
            //token genarate

            const token = jwt.sign(
                {
                    email: user.email,
                    firstname: user.firstname,
                    lastname: user.lastname,
                    isAdmin: user.isAdmin,
                    isBlocked: user.isblocked,
                    isEmailVerified: user.isEmailverified,
                    image: user.image
                },
                process.env.JWT_SECRET,
                { expiresIn: "48h" }

            )
            res.json({
                token: token,
                isAdmin: user.isAdmin
            })
        }


    } catch (error) {

        console.log(error.response?.data || error.message)

        res.status(401).json({
            message: "Google Authentication Failed"
        })
    }
}

export async function sendOTP(req, res) {
    const email = req.body.email

    try {
        const user = await User.findOne(
            {
                email: email
            }
        )

        if (user == null) {
            res.status(404).json({
                message: "User Not Found"
            })
            return
        }
        //delete existing OTPs for the email
        await OTP.deleteOne({ email: email })

        //otp genarate and save it in database
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString()

        const newOTP = new OTP({
            email: email,
            otp: otpCode
        })
        await newOTP.save()

        const message = {
            from: process.env.GMAIL,
            to: email,
            subject: "Password Reset OTP-I Computers",
            text: "Your Otp for password reset is " + otpCode + " . It is valied for 10 minites"
        }

        transpoter.sendMail(message, (error, info) => {
            if (error) {
                console.log(error)
            } else {
                console.log("Email sent : " + info.response)
                res.json({
                    message: "Otp Send sussessfully"
                })
            }
        })

    } catch (error) {
        res.status(500).json({
            message: "Error sending Otp"
        })
    }
}

export async function verifyOTPAndResetPassword(req, res) {
    const email = req.body.email
    const otp = req.body.otp
    const newPassword = req.body.newPassword

    try {
        const otpRecord = await OTP.findOne({ email: email })

        if (otpRecord == null) {
            res.status(400).json({
                message: "invalied otp"
            })
            return
        }

        if (otpRecord.otp !== otp) {
            res.status(400).json({
                message: "Invalied Otp"
            })
            return
        }

        const otpAge = (Date.now() - otpRecord.createdTime.getTime()) / (1000 * 60)

        if (otpAge > 10) {
            await OTP.deleteOne({ email: email })
            res.status(400).json({
                message: "otp expired"
            })
            return
        }


        const hashedPassword=bcrypt.hashSync(newPassword,10)
        await User.findOneAndUpdate(
            {email : email},
            {password:hashedPassword}
        )
        await OTP.deleteOne({email:email})

        res.json({
            message:"Password Reset Sussessfully"
        })



    } catch (error) {
        res.status(500).json({
            message: "error reset Password"
        })
    }

}


export function isAdmin(req) {
    if (req.user == null) {
        return false
    }
    if (req.user.isAdmin) {
        return true
    } else {
        return false
    }
}