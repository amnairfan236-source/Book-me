import Availability from "../models/Availability.js";

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const getAvailability = async (req, res) => {
  try {
    let availability = await Availability.findOne({ ownerId: req.user._id });
    if (!availability) {
      availability = await Availability.create({
        ownerId: req.user._id,
        slots: DAY_ORDER.map((day) => ({
          day,
          startTime: "09:00",
          endTime: "17:00",
          enabled: ["Saturday", "Sunday"].includes(day) ? false : true
        }))
      });
    }
    return res.json({ availability });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateAvailability = async (req, res) => {
  try {
    const { timezone, slots } = req.body;
    const sortedSlots = [...(slots || [])].sort(
      (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)
    );

    const availability = await Availability.findOneAndUpdate(
      { ownerId: req.user._id },
      { timezone: timezone || "Asia/Karachi", slots: sortedSlots },
      { new: true, upsert: true }
    );

    return res.json({ availability });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};