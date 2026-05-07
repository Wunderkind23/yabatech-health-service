import { QueryInterface, DataTypes } from 'sequelize';

export default {
  async up(queryInterface: QueryInterface) {
    // await queryInterface.createTable('example', {
    //   id: {
    //     type: DataTypes.INTEGER.UNSIGNED,
    //     autoIncrement: true,
    //     primaryKey: true,
    //   },
  
    //   createdAt: {
    //     type: DataTypes.DATE,
    //     allowNull: false,
    //   },
    //   updatedAt: {
    //     type: DataTypes.DATE,
    //     allowNull: false,
    //   },
    // });

    // await queryInterface.addIndex('example', ['companyId', 'slug'], {
    //   unique: true,
    // });
  },

  async down(queryInterface: QueryInterface) {
    // await queryInterface.dropTable('example');
  },
};
