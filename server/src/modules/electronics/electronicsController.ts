import { Request, Response } from "express";
import { Electronic } from "../../models/electronicsModel";

const getElectronics = async (req: Request, res: Response) => {
  try {
    const response = await Electronic.find();

    res.status(200).json({
      message: "Electronics fetched successfully",
      data: response,
    });
  } catch (error) {
    console.error("Error fetching electronics:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

const addElectronics = async (req: Request, res: Response) => {
  try {
    const newElectronic = new Electronic(req.body);
    const savedElectronic = await newElectronic.save();
    const dataExists = await Electronic.exists({ _id: savedElectronic._id });

    // Kalau data sudah ada
    if (dataExists) {
      return res.status(400).json({
        message: "Electronic with the same ID already exists",
      });
    }

    // Data berhasil ditambahkan
    res.status(201).json({
      message: "Electronic added successfully",
      data: savedElectronic,
    });
  } catch (error) {
    console.error("Error adding electronic:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export { getElectronics, addElectronics };
