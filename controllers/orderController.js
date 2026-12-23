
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

export async function getOrders(req, res) {
    try {

        const pageSizeinString = req.params.pageSize || "10"
        const pageNumberinString = req.params.pageNumber || "1"

        const pageSize = parseInt(pageSizeinString)
        const pageNumber = parseInt(pageNumberinString)

        if (pageSize<1 || pageSize>100) {
                res.status(400)({
                    message :"Page size Should Be Between 1 and 100"
                })
            
            }


        if (req.user == null) {
            res.status(401).json({
                message: "You need to log First"
            })
            return
        }

        if (req.user.isAdmin) {

            const orderCount = await order.countDocuments()
            const totalPages = Math.ceil(orderCount / pageSize)
            const orders = await order.find().sort({ data: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize).limit(pageSize)

            res.status(200).json({
                orders: orders,
                totalPages: totalPages,
                total:orderCount
            })
        } else {
            const orders = await order.find({ email: req.user.email }).sort({ data: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize).limit(pageSize)
           res.status(200).json({
                orders: orders, 
                totalPages: totalPages,
                total:orderCount
            })
        }


    } catch (error) {
        res.status(500).json({
            message: "Error Fetching Orders"
        })
    }
}

export async function updateOrderStatusAndNotes(req, res) {

    if (!req.user || !req.user.isAdmin) {
        return res.status(403).json({
            message: "You Are Not Allowed To Perform This Action"
        })
    }

    try {

        const orderId = req.params.orderId

        const updatedOrder = await order.findOneAndUpdate(
            { orderId: orderId },
            {
                status: req.body.status,
                notes: req.body.notes
            },
            { new: true }
        )

        if (!updatedOrder) {
            return res.status(404).json({
                message: "Order Not Found"
            })
        }

        return res.status(200).json({
            message: "Order Updated Successfully",
            order: updatedOrder
        })

    } catch (error) {

        console.log("UPDATE ORDER ERROR:", error)

        return res.status(500).json({
            message: "Error Updating Order Status",
            error: error.message
        })
    }
}