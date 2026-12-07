import express from "express";
import {findByEmail} from "../utils/db.js";
import bcrypt from "bcryptjs";
import {randomUUID} from "crypto";
import {readUsers , writeUsers} from "../utils/db.js";
import {signToken} from "../utils/jwt.js";
import authenticate from "../middleware/authenticate.js";
import {blacklistToken} from "../utils/token-blacklist.js";

const router = express.Router();

router.post("/register", async (req, res) => {
    const {email, password} = req.body;
    if (!email || !password){
        res.status(400).json({ message : "Email and password are required" });
        return;
    }

    const exist = await findByEmail(email);
    if (exist){
        res.status(409).json({ message : "Email already in use" });
        return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const users = readUsers();
    const newUser = {
        id: randomUUID(),
        email,
        passwordHash,
        role: "user",
    };
    users.push(newUser);
    writeUsers(users);

    const token = signToken({
        id : newUser.id,
        email: newUser.email,
        role: newUser.role
    });

    res.status(201).json({message: "User registered successfully" , token})
});

router.post("/login", async (req, res) => {
    const {email, password} = req.body;
    if (!email || !password){
        res.status(400).json({ message : "Email and password are required" });
        return;
    }

    const user = await findByEmail(email);
    if (!user){
        res.status(401).json({ message : "Invalid credentials" });
        return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
        return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({ message: "Login successful", token });
})

router.get("/profile", authenticate, (req, res) => {
    res.json({ user: req.user })
})

router.post("/logout", authenticate, (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "No token provided" });
    }
    const token = authHeader.split(" ")[1];

    blacklistToken(token)
    return res.json({ message: "Logged out successfully" });
})

export default router;