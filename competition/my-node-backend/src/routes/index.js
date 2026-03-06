const express = require('express');
const User = require('../models/user');

module.exports = (db) => {
    const router = express.Router();
    const userModel = new User(db);

    router.post('/users', async (req, res) => {
        try {
            const userId = await userModel.createUser(req.body);
            res.status(201).json({ id: userId, ...req.body });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    router.get('/users', async (_req, res) => {
        try {
            const users = await userModel.getAllUsers();
            res.status(200).json(users);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    router.get('/users/:id', async (req, res) => {
        try {
            const user = await userModel.getUserById(req.params.id);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }
            return res.status(200).json(user);
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    });

    router.put('/users/:id', async (req, res) => {
        try {
            const affectedRows = await userModel.updateUser(req.params.id, req.body);
            if (affectedRows === 0) {
                return res.status(404).json({ message: 'User not found' });
            }
            const updatedUser = await userModel.getUserById(req.params.id);
            return res.status(200).json(updatedUser);
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    });

    router.delete('/users/:id', async (req, res) => {
        try {
            const affectedRows = await userModel.deleteUser(req.params.id);
            if (affectedRows === 0) {
                return res.status(404).json({ message: 'User not found' });
            }
            return res.status(204).send();
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    });

    return router;
};
