import findAllItems from "./findAllItems";
import findRequested from "./findRequested";
import findItemById from "./findItemById";
import updateProfile from "./updateProfile";
import updateSchedule from "./updateSchedule";
import removeItem from "./removeItem";
import removeAppointment from "./removeAppointment";
import updateImage from "./updateImage";
import updateSlotStatus from "./updateSlotStatus";
import updateScheduleStatus from "./updateScheduleStatus";
import createSlot from "./createSlot";
import removeSlot from "./removeSlot";

const doctorControllers = {
  findAllItems,
  findRequested,
  findItemById,
  updateProfile,
  updateSchedule,
  removeItem,
  removeAppointment,
  updateImage,
  updateSlotStatus,
  updateScheduleStatus,
  createSlot,
  removeSlot,
};

export default doctorControllers;
