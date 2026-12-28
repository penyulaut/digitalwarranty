const express = require("express");
const router = express.Router();
import { getElectronics } from "./electronicsController";
import { addElectronics } from "./electronicsController";

router.get("/getElectronics", getElectronics);
router.post("/addElectronics", addElectronics);

export { router as electronicsRoutes };
