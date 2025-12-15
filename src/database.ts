import { Sequelize } from "sequelize";

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: "./ecommerce.db",
  logging: false
});

export default sequelize;
