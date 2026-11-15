// import * as {{resource}}Service from "../services/{{resource}}.service.js";

// export const list = async (req, res) => {
//   const { page, limit } = req.validated.query;
//   const { items, total } = await {{resource}}Service.list({ page, limit });
//   res.json({
//     success: true,
//     data: items,
//     meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
//   });
// };

// export const create = async (req, res) => {
//   const {{resource}} = await {{resource}}Service.create(req.validated.body);
//   res.status(201).json({ success: true, data: {{resource}} });
// };
