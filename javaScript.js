document.addEventListener('DOMContentLoaded', () => {
    // Initialize MathQuill
    let MQ = MathQuill.getInterface(2);
    let mathFieldSpan = document.getElementById('math-field');
    let latexSpan = document.getElementById('latex-output');
    //create an editable math field for the answer
    let mathField = MQ.MathField(mathFieldSpan, {
        handlers: {
            edit: function () {
                let enteredMath = mathField.latex();
                latexSpan.textContent = enteredMath;
            }
        }
    });
    MQ.MathField(document.getElementById('math-field'), { autoCommands: 'sin' });
    MQ.MathField(document.getElementById('math-field'), { autoCommands: 'cos' });
    MQ.MathField(document.getElementById('math-field'), { autoCommands: 'log' });
});
function enter() {
    const mathFieldSpan = document.getElementById('math-field');
    //get entered math from the math field
    const enteredMath = document.getElementById('latex-output').textContent;
    const resultDisplay = document.getElementById('result');
    //parse the entered math to binary tree
    const exp = parse(enteredMath);
    console.log(JSON.stringify(exp, null, 2));
    //differentiate the binary tree recursively
    let result = differentiate(exp);
    console.log(JSON.stringify(result, null, 2));
    //simplify the binary tree
    let simplified = simplify(result);
    console.log(JSON.stringify(simplified, null, 2));
    //convert the simplified binary tree back to string
    resultDisplay.textContent = toString(simplified);
}
function split(input) {
    //match patterns for numbers, variables, operators, and functions
    const regex = /\s*(\d+(?:\.\d+)?|[a-zA-Z]+|[+\-*\/^{}]|(\\frac)|(\\left\()|(\\right\))|(\\cdot))/gy;
    const exp = [];
    let position = 0;
    //travers the input string and match the patterns using regex and store them in an array as either numbers, variables, operators, or functions
    while (position < input.length) {
        regex.lastIndex = position;
        const match = regex.exec(input);

        if (!match) {
            throw new Error("Invalid character at position " + position);
        }

        exp.push(match[1]);
        position = regex.lastIndex;
    }

    return exp;
}
function parse(input) {
    const exp = split(input);
    exp.forEach((value, index) => { console.log(`${index}:${value}`) });
    let pos = 0;
    //helper functions
    function front() {
        return exp[pos];
    }
    function next() {
        return exp[pos++];
    }

    function expression(minPrecedence) {
        let left;
        const current = next();

        //if the current string is a number, create a number node
        if (!isNaN(current)) {
            left = { type: "num", value: Number(current) };
        }

        //when detecting a negative sign with no operand before it, interpret it as a unary operation and make the next operand a negative number or variable multiplied by -1
        else if (current === "-") {
            const next = expression(3);
            if (next.type === "num") {
                left = { type: "num", value: -next.value };
            } else {
                left = {
                    type: "bin",
                    op: "*",
                    left: { type: "num", value: -1 },
                    right: expression(3)
                };
            }
        }
        //if the current string is a letter, check if it is a function or a variable
        else if (/^[a-zA-Z]+$/.test(current)) {
            //if followed by bracket, it is a function, otherwise it is a variable
            if (front() === "\\left(") {
                next();
                //parse the argument of the function
                const arg = expression(0);
                //check for brackets not closed
                if (next() !== "\\right)") {
                    throw new Error("Missing closing parenthesis");
                }
                //create a function node with the function name and argument
                left = { type: "func", name: current, arg };
            } else {
                //create a variable node with the variable name
                left = { type: "var", name: current };
            }
            //if the current string is bracket, parse the argument inside into a node
        } else if (current === "\\left(") {
            left = expression(0);
            if (next() !== "\\right)") {
                throw new Error("Missing closing parenthesis");
            }
        }
        //if the current string is a curly bracket, parse the argument inside into a node
        else if (current === "{") {
            left = expression(0);
            if (next() !== "}") {
                throw new Error("Missing closing parenthesis");
            }
        }
        //if the current string is a fraction, parse the numerator and denominator into nodes and create a binary node with the operator as division
        else if (current === "\\frac") {
            if (next() !== "{") {
                throw new Error("Expected '{' after \\frac");
            }
            left = expression(0);
            if (next() !== "}") {
                throw new Error("Expected '}' after numerator");
            }
            if (next() !== "{") {
                throw new Error("Expected '{' before denominator");
            }
            let right = expression(0);
            if (next() !== "}") {
                throw new Error("Expected '}' after denominator");
            }
            let op = "/";
            left = { type: "bin", op, left, right };
        }
        //if the current string is none of the above, such as an operator without an operand before it, throw an error
        else {
            throw new Error("Unexpected exp: " + current);
        }
        //define the precedence of the operators so the parser can parse the expression according to order of operations
        const precedence = {
            "+": 1,
            "-": 1,
            "\\cdot": 2,
            "^": 4
        };
        //check if operator exist and if the operator has higher precedence and should be avaluated first
        while (front() && precedence[front()] >= minPrecedence) {
            const op = next();
            const p = precedence[op];

            //left associative operators should be evaluated from left to right, so the current operator have higher precedence than the next operator
            const nextMin = op === "^" ? p : p + 1;
            //parse the right operand into a node
            const right = expression(nextMin);
            //handle multiplication operator because it is represented by \cdot in latex, but should be represented by * in the binary tree
            if (op === "\\cdot") {
                let op = "*";
                left = {
                    type: "bin",
                    op,
                    left,
                    right
                };
                //create a binary node with the operator and left and right operands for other operators
            } else {
                left = {
                    type: "bin",
                    op,
                    left,
                    right
                };
            }
        }

        return left;
    }

    const result = expression(0);
    //if there are still unparsed strings(which means the input is invalid), throw an error
    if (pos !== exp.length) {
        throw new Error("Unexpected exp: " + front());
    }

    return result;
}
function differentiate(node, variable = "x") {
    //constant rule
    if (node.type === "num") {
        return { type: "num", value: 0 };
    }
    //variable rule
    if (node.type === "var") {
        return node.name === variable ? { type: "num", value: 1 } : { type: "num", value: 0 };
    }
    //handles operators
    if (node.type === "bin") {
        const u = node.left;
        const v = node.right;
        //differentiate the left and right operands recursively
        const du = differentiate(u, variable);
        const dv = differentiate(v, variable);

        switch (node.op) {
            //sum and difference rule
            case "+":
                return bin("+", du, dv);

            case "-":
                return bin("-", du, dv);
            //product rule
            case "*":
                return bin("+",
                    bin("*", du, v),
                    bin("*", u, dv)
                );
            //quotient rule
            case "/":
                return bin("/",
                    bin("-",
                        bin("*", du, v),
                        bin("*", u, dv)
                    ),
                    bin("^", v, { type: "num", value: 2 })
                );
            //power rule
            case "^":
                //constant power rule
                if (v.type === "num") {
                    return bin("*",
                        bin("*",
                            { type: "num", value: v.value },
                            bin("^", u, {
                                type: "num",
                                value: v.value - 1
                            })
                        ),
                        du
                    );
                }
                //general power rule
                return bin("*",
                    node,
                    bin("+",
                        bin("*", dv, func("ln", u)),
                        bin("/", bin("*", v, du), u)
                    )
                );
        }
    }
    //handles functions
    if (node.type === "func") {
        const u = node.arg;
        const du = differentiate(u, variable);

        switch (node.name) {
            //trig rules
            case "sin":
                return bin("*", func("cos", u), du);

            case "cos":
                return bin("*",
                    bin("*",
                        { type: "num", value: -1 },
                        func("sin", u)
                    ),
                    du
                );

            case "tan":
                return bin("/",
                    du,
                    bin("^", func("cos", u), {
                        type: "num", value: 2
                    })
                );
            //logarithmic rule
            case "ln":
                return bin("/", du, u);
            //exponential rule
            case "exp":
                return bin("*", func("exp", u), du);
            //function that is not included in the differentiation rules will throw an error
            default:
                throw new Error("Unsupported function: " + node.name);
        }
    }
}
//helper functions to create nodes for the binary tree
function bin(op, left, right) {
    return { type: "bin", op, left, right };
}
function func(name, arg) {
    return { type: "func", name, arg };
}

function simplify(node) {
    if (node.type === "num" || node.type === "var") {
        return node;
    }
    //simplify the argument for functions
    if (node.type === "func") {
        return {
            type: "func",
            name: node.name,
            arg: simplify(node.arg)
        };
    }
    //if node is operator, simplify the operands recursively
    let left = simplify(node.left);
    let right = simplify(node.right);
    //helper functions
    function isNum(n) {
        return n.type === "num";
    }
    function value(n) {
        return n.value;
    }
    //if both operands are numbers, evaluate operation
    if (isNum(left) && isNum(right)) {
        switch (node.op) {
            case "+": return { type: "num", value: value(left) + value(right) };
            case "-": return { type: "num", value: value(left) - value(right) };
            case "*": return { type: "num", value: value(left) * value(right) };
            case "/":
                //avoid divide by zero error
                if (value(right) !== 0) {
                    return { type: "num", value: value(left) / value(right) };
                }
                break;
            case "^": return { type: "num", value: value(left) ** value(right) };
        }
    }

    if (node.op === "+") {
        if (isNum(left) && value(left) === 0) return right;
        if (isNum(right) && value(right) === 0) return left;
    }

    if (node.op === "-") {
        if (isNum(right) && value(right) === 0) return left;
        if (isNum(left) && value(left) === 0) {
            return simplify(bin("*",
                { type: "num", value: -1 }, right));
        }
    }

    if (node.op === "*") {
        if ((isNum(left) && value(left) === 0) ||
            (isNum(right) && value(right) === 0)) {
            return { type: "num", value: 0 };
        }
        if (isNum(left) && value(left) === 1) return right;
        if (isNum(right) && value(right) === 1) return left;
    }

    if (node.op === "/") {
        if (isNum(left) && value(left) === 0) {
            return { type: "num", value: 0 };
        }
        if (isNum(right) && value(right) === 1) return left;
    }

    if (node.op === "^") {
        if (isNum(right) && value(right) === 0) {
            return { type: "num", value: 1 };
        }
        if (isNum(right) && value(right) === 1) return left;
    }

    return { type: "bin", op: node.op, left, right };
}
//binary to string
function toString(node, parentPrecedence = 0) {
    if (node.type === "num") {
        return String(Number(node.value.toFixed(10)));
    }

    if (node.type === "var") {
        return node.name;
    }

    if (node.type === "func") {
        return `${node.name}(${toString(node.arg)})`;
    }

    const precedence = {
        "+": 1,
        "-": 1,
        "*": 2,
        "/": 2,
        "^": 4
    };

    const p = precedence[node.op];
    //recursively convert the left and right operands to string
    const left = toString(node.left, p);
    const right = toString(
        node.right,
        p + (node.op === "^" ? -1 : 1)
    );
    let result;
    //handle multiplication operator because it is represented by \cdot in latex, but should be represented by * in the binary tree
    if (node.op === "*") {
        //if the left operand is a number and the right operand is a variable, do not add \cdot between them
        if (node.left.type === "num" && node.right.type === "var") {
            result = `${left}${right}`;
        } else {
            result = `${left} \\cdot ${right}`;
        }
    } else {
        result = `${left} ${node.op} ${right}`;
    }
    //add parentheses if the current operator has lower precedence than the parent operator
    if (p < parentPrecedence) {
        result = `(${result})`;
    }

    return result;
}