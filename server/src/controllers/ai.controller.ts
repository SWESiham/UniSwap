import { Request, Response } from 'express';
import { analyzeImages } from '../services/ai.service';
import Category from '../models/Category';

export const analyze = async (req: Request, res: Response) => {
    try {
        const files = (req.files as Express.Multer.File[]) || [];
        if (!files.length) {
            return res.status(400).json({ message: "No Images" });
        }

        const lang = req.body.lang === "ar" ? "ar" : "en";

        const imgUrls = files.map(
            (f) => `data:${f.mimetype};base64,${f.buffer.toString('base64')}`
        );

        try {
            const cats = await Category.find({ isActive: true });
            const names = cats.map((c: any) => c.name);
            const result = await analyzeImages(files, names, lang);
            const cat = cats.find((c) => c.name === result.category);
            return res.json({ ...result, categoryId: cat?.id, images: imgUrls });
        } catch (err) {
            console.error("AI failed", err);
            return res.status(200).json({
                fallback: true,
                message: lang === "ar"
                    ? "مقدرناش نحلل الصور، كمّل البيانات يدوياً"
                    : "We couldn't analyze the images, please fill the details manually",
                images: imgUrls,
            });
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};