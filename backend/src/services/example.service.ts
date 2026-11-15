// import { db } from "../config/db.js";
// import { ApiError } from "../utils/ApiError.js";

// export const list = async ({ page, limit }) => {
//   const [items, total] = await Promise.all([
//     db.{{resource}}.findMany({
//       skip: (page - 1) * limit,
//       take: limit,
//       orderBy: { createdAt: "desc" },
//     }),
//     db.{{resource}}.count(),
//   ]);
//   return { items, total };
// };

// export const create = async (data) => {
//   return db.{{resource}}.create({ data });
// };
