// @ts-nocheck -- old code, typed when its feature is moved
const error=(msg='Something Went Wrong',status=500)=>{
    const e=new Error(msg)
    e.status=status
    return e;
}
export default error;