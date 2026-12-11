let MQ;
let problemI;
let problemSpan;
let answerI;
let answerSpan;
let flag=Array(5).fill(false);
let problem={
        0:'\\frac{d}{dx}(x+3x^{-1}-\\frac{7}{3}x^{-3}+1)',
        1:'\\frac{d}{dt}(t^{3}-12t^{2}+36t)',
        2:'\\frac{d}{dx}(\\frac{e^{x}}{x+1})',
        3:'\\frac{d}{dx}(x^{2}\\sin(x))',
        4:'\\frac{d}{dx}(4x^{3}-6\\sqrt{x}+\\frac{2}{x}-9)'
    };
let answer={
        0:'1-3\\cdot x^{-2}+7\\cdot x^{-4}',
        1:'3\\cdot t^2-24\\cdot t+36',
        2:'e^x\\cdot x\\cdot\\left(x+1\\right)^{-2}',
        3:'2\\cdot x\\cdot\\sin\\left(x\\right)+x^2\\cdot\\cos\\left(x\\right)',
        4:'12\\cdot x^2-3\\cdot x^{-\\frac{1}{2}}-2\\cdot x^{-2}'
    }
let num;
document.addEventListener('DOMContentLoaded',()=>{
    // Initialize MathQuill
    MQ=MathQuill.getInterface(2);
    problemI=document.getElementById("problem");
    //create a static math field for the problem
    problemSpan=MQ.StaticMath(problemI);
    answerI=document.getElementById("answer");
    //create an editable math field for the answer
    answerSpan=MQ.MathField(answerI,{
        handlers: {
            edit: function() {}
        }
    });
    next();
});
function next(){
    let isCompleted=true;
    //check if all problems have been completed
    for(let i=0;i<flag.length;i++){
        if(flag[i]==false){
            isCompleted=false;
            break;
        }
    }
    if(isCompleted){
        alert("You have completed all the problems!");
        return;
    }
    //generate a random number between 0 and 4 that has not been used yet
    do{
        num=parseInt(Math.random()*5);
    }while(flag[num]==true);
    flag[num]=true;
    //display the problem
    problemSpan.latex(problem[num]);
}
//check if the user's answer is correct
function submit(){
    let userAnswer=answerSpan.latex();
    console.log("User Answer: " + userAnswer);
    let correctAnswer=answer[num];
    console.log("Correct Answer: " + correctAnswer);
    if(userAnswer==correctAnswer){
        alert("Correct!");
        next();
    }else{
        alert("Incorrect. Please try again.");
    }
}