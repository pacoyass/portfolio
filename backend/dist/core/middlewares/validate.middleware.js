import { ZodError } from "zod";
import { BadRequestError } from "../errors/errors.js";
export const validate = (schema) => {
    return async (req, res, next) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            return next();
        }
        catch (error) {
            if (error instanceof ZodError || (error && error.name === "ZodError")) {
                return next(new BadRequestError(error.issues.map((e) => e.message).join(", ")));
            }
            return next(error);
        }
    };
};
