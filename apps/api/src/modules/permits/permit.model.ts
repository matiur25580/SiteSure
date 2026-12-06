import {Schema,model} from "mongoose";
const permitSchema=new Schema({
 organizationId:{type:Schema.Types.ObjectId,ref:"Organization",required:true},
 reference:{type:String,required:true},
 permitType:{type:String,enum:["hot_work","confined_space","working_at_height","electrical_isolation","excavation","lifting_operation","general"],required:true},
 title:{type:String,required:true,trim:true,maxlength:160},
 scope:{type:String,required:true,trim:true,maxlength:4000},
 location:{type:String,required:true,trim:true,maxlength:240},
 hazards:[{type:Schema.Types.ObjectId,ref:"Hazard"}],
 controlMeasures:[{type:String,trim:true,maxlength:500}],
 startAt:{type:Date,required:true},
 endAt:{type:Date,required:true},
 status:{type:String,enum:["draft","submitted","approved","rejected","active","suspended","completed","cancelled"],default:"draft",required:true},
 requestedBy:{type:Schema.Types.ObjectId,ref:"User",required:true},
 reviewedBy:{type:Schema.Types.ObjectId,ref:"User",default:null},
 reviewNote:{type:String,trim:true,maxlength:2000,default:""},
 activatedAt:{type:Date,default:null},
 closedAt:{type:Date,default:null}
},{timestamps:true,versionKey:false});
permitSchema.index({organizationId:1,reference:1},{unique:true});
permitSchema.index({organizationId:1,status:1,startAt:1});
permitSchema.index({organizationId:1,permitType:1,createdAt:-1});
permitSchema.index({organizationId:1,endAt:1,status:1});
export const Permit=model("Permit",permitSchema);
