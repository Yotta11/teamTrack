
import pool from "../config/db.js";

async function testConnection() {
  try {
    const result = await pool.query(`
      SELECT
        NOW() AS date,
        current_database() AS database,
        current_user AS user
    `);

    console.log("Connexion Neon réussie !");
    console.log(result.rows[0]);
  } catch (error) {
    console.error("Échec de connexion :", error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
