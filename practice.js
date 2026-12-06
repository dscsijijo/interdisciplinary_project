let MQ;
let problemI;
let problemSpan;
let answerI;
let answerSpan;
let answer
let flag=Array(5).fill(false);
document.addEventListener('DOMContentLoaded',()=>{
    MQ=MathQuill.getInterface(2);
    problemI=document.getElementById("problem");
    problemSpan=MQ.StaticMath(problemI);
    answerI=document.getElementById("answer");
    answerSpan=MQ.MathField(answerI,{
        handlers: {
            edit: function () {
                answer= answerSpan.latex();
            }
        }
    });
    next();
});
function next(){
    let isCompleted=true;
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
    let num;
    do{
        num=parseInt(Math.random()*5);
    }while(flag[num]==true);
    flag[num]=true;
    let problem={
        0:'\\frac{d}{dx}(x+3x^{-1}-\\frac{7}{3}x^{-3}+1)',
        1:'\\frac{d}{dt}(t^{3}-12t^{2}+36t)',
        2:'\\frac{d}{dx}(\\frac{e^{x}}{x+1})',
        3:'\\frac{d}{dx}(x^{2}\\sin(x))',
        4:'\\frac{d}{dx}(4x^{3}-6\\sqrt{x}+\\frac{2}{x}-9)'
    };
    let answer={
        0:'',
        1:'',
        2:'',
        3:'',
        4:''
    }
    problemSpan.latex(problem[num]);
}