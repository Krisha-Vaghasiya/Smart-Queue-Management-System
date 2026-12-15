
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');

const checkAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const admin = await User.findOne({
      email: 'disha@gmail.com',
    }).select('+password');

    if (!admin) {
      console.log('Admin account not found!');
      return;
    }

    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
    console.log('Password exists:', !!admin.password);

    const isPasswordCorrect = await bcrypt.compare(
      'disha@123',
      admin.password
    );

    console.log('Password matches:', isPasswordCorrect);

  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
};

checkAdmin();
