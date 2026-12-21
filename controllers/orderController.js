
import order from "../models/order.js"
import Product from "../models/Product.js"

export default async function createOrder(req, res) {

    const user = req.user
    if (user == null) {
        res.status(401).json({
            message: "You Need To Login First"
        })
        return
    }

    try {

        // const orderId="ORD00000001"

        const lastorder = await order.findOne().sort({ date: -1 })

        let newOrderNumberInString = "00000001"

        if (lastorder != null) {
            const lastorderIdInString = lastorder.orderId
            const lastOrdernumberInString = lastorderIdInString.replace("ORD", "")
            const lastOrderNumber = parseInt(lastOrdernumberInString)
            const newOrderNumber = lastOrderNumber + 1
            newOrderNumberInString = newOrderNumber.toString().padStart(8, "0")
        }

        const orderData = {
            orderId: "ORD" + newOrderNumberInString,
            email: user.email,
            firstName: user.firstname,
            lastName: user.lastname,
            addressLineOne: req.body.addressLineOne,
            addressLineTwo: req.body.addressLineTwo,
            city: req.body.city,
            state: req.body.state,
            postalCode: req.body.postalCode,
            phone: req.body.phone,
            total: 0,
            items: [],

        }

        if (req.body.firstName != null && req.body.firstName != "") {
            orderData.firstName = req.body.firstName
        }

        if (req.body.lastName != null && req.body.lastName != "") {
            orderData.lastName = req.body.lastName
        }

        for (let i = 0; i < req.body.items.length; i++) {
            const product = await Product.findOne({
                prodctId: req.body.items[i].prodctId
            })

            if (product == null || !product.isAvailable) {
                res.status(400).json({
                    message: "Product With ProductId " + req.body.items[i].prodctId + " Not found"
                })
                return
            } else {
                orderData.items.push(
                    {
                        product: {
                            prodctId: product.prodctId,
                            name: product.name,
                            price: product.price,
                            labelledPrice: product.labelledPrice,
                            image: product.images[0]
                        },
                        quantity: req.body.items[i].quantity
                    }
                )

                orderData.total += product.price * req.body.items[i].quantity
            }
        }

        const newOrder = new order(orderData)
        await newOrder.save()

        res.status(201).json({
            message: "Order Created Successfully",
            order: newOrder
        })

    } catch (error) {
          console.log("ORDER ERROR:", error)

    res.status(500).json({
        message: "Error Creating Order",
        error: error.message
    })
    }

}

export async function getOrders(req,res) {
    try{
        if (req.user==null) {
                res.status(401).json({
                    message:"You need to log First"
                })
                return
        }

        if (req.user.isAdmin) {
            const orders =await order.find()
            res.status(200).json(orders)
        }else{
            const orders= await order.find({email:req.user.email})
            res.status(200).json(orders)
        }


    }catch(error){
        res.status(500).json({
            message:"Error Fetching Orders"
        })
    } 
}