import type { ServiceName } from "@smd/shared-types";
import express, { type Express } from "express";

export const serviceName: ServiceName = "api";
export const app: Express = express();
