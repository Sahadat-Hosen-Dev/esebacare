// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
const {Schema,model}=mongoose;

const testResultSchema=new Schema({
    name:String,
    image:String
})
const TestResult=model('TestResult',testResultSchema)
export default TestResult;