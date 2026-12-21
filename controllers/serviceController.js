import Service from "../models/Service.js";

export const getMyServices = async (req, res) => {
  try {
    const services = await Service.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ services });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createService = async (req, res) => {
  try {
    const { title, description, price, duration, icon } = req.body;
    if (!title || price === undefined) {
      return res.status(400).json({ message: "Title and price are required" });
    }

    const service = await Service.create({
      ownerId: req.user._id,
      title: title.trim(),
      description: description || "",
      price: Number(price),
      duration: Number(duration) || 30,
      icon: icon || "Calendar"
    });

    return res.status(201).json({ service });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const toggleServiceStatus = async (req, res) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!service) return res.status(404).json({ message: "Service not found" });

    service.isActive = !service.isActive;
    await service.save();
    return res.json({ service });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteService = async (req, res) => {
  try {
    const service = await Service.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id });
    if (!service) return res.status(404).json({ message: "Service not found" });

    return res.json({ message: "Service deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};