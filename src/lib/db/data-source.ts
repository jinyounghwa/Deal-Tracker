import "reflect-metadata";
import { DataSource } from "typeorm";
import { Deal } from "./entities/Deal";

export const AppDataSource = new DataSource({
  type: "sqlite",
  database: "database.sqlite",
  synchronize: true, // Only for development/prototype
  logging: false,
  entities: [Deal],
  migrations: [],
  subscribers: [],
});

let isInitialized = false;

export const getDataSource = async () => {
  if (!isInitialized) {
    await AppDataSource.initialize();
    isInitialized = true;
  }
  return AppDataSource;
};
