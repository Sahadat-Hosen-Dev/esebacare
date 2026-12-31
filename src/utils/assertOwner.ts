import { AuthUser } from "@src/types/auth";
import error from "@src/utils/error";

/** Profiles share their id with the account: users may only work on their own. */
const assertOwner = (id: string, user: AuthUser) => {
  if (String(user._id) !== id) throw error(403, "Forbidden", "Permission Denied");
};

export default assertOwner;
