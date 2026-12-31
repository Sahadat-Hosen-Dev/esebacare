// @ts-nocheck -- old code, typed when its feature is moved
import mongoose from 'mongoose';
const {Schema,model}=mongoose

const testRecommendationSchema=new Schema({
    testName:String,
    image:String
})
const TestRecommendation=model('TestRecommendation',testRecommendationSchema)
export default TestRecommendation;