import { getDataSource } from "./data-source";
import { Deal } from "./entities/Deal";

export const getDealRepository = async () => {
  const dataSource = await getDataSource();
  return dataSource.getRepository(Deal);
};
