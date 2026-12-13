import express from "express";
import { clinicDetails } from "../config/clinic.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json(clinicDetails);
});

export default router;
