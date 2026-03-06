class User {
    constructor(db) {
        this.db = db;
    }

    createUser(userData) {
        return new Promise((resolve, reject) => {
            const query = 'INSERT INTO users SET ?';
            this.db.query(query, userData, (error, results) => {
                if (error) return reject(error);
                resolve(results.insertId);
            });
        });
    }

    getUserById(userId) {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM users WHERE id = ?';
            this.db.query(query, [userId], (error, results) => {
                if (error) return reject(error);
                resolve(results[0]);
            });
        });
    }

    updateUser(userId, userData) {
        return new Promise((resolve, reject) => {
            const query = 'UPDATE users SET ? WHERE id = ?';
            this.db.query(query, [userData, userId], (error, results) => {
                if (error) return reject(error);
                resolve(results.affectedRows);
            });
        });
    }

    deleteUser(userId) {
        return new Promise((resolve, reject) => {
            const query = 'DELETE FROM users WHERE id = ?';
            this.db.query(query, [userId], (error, results) => {
                if (error) return reject(error);
                resolve(results.affectedRows);
            });
        });
    }

    getAllUsers() {
        return new Promise((resolve, reject) => {
            const query = 'SELECT * FROM users';
            this.db.query(query, (error, results) => {
                if (error) return reject(error);
                resolve(results);
            });
        });
    }
}

module.exports = User;