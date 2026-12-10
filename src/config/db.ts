import mongoose from "mongoose";

const connectDB = async function () {
  const uri = process.env.MONGODBSTRINGURI;
  if (!uri) {
    throw new Error("MONGODBSTRINGURI is not set");
  }
  try {
    await mongoose.connect(uri);
    console.log("Succesfully connected to Mongo Db");
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

export default connectDB;
