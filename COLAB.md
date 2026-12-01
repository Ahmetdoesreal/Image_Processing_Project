# Run Image Spatter in Google Colab

[Open the Image Spatter notebook in Colab](https://colab.research.google.com/github/Ahmetdoesreal/Image_Processing_Project/blob/main-candidate/Image_Spatter_Demo.ipynb)

1. Click **Connect**, then run **Set up the notebook** with **Shift + Enter**. It downloads the shared Python engine and the teaching images. The default CPU runtime is enough.
2. In **Review your own photo**, set `upload_in_colab = True` and run the cell. Choose one photo from your computer. You can also upload it using the **Files** sidebar and paste its path, for example `/content/photo.jpg`, into `review_image_path`. Leave `upload_in_colab = False` when entering a path.
3. If you have an earlier copy, upload it through **Files** and set `review_reference_path`. The two images need the same dimensions and framing. For an example with known changes, set the image to `outputs/edited.jpg` and the earlier copy to `outputs/control.jpg`.
4. Run **Automatic findings**. It marks matching areas and local changes in grain, displays any recognized editing notes, and shows a difference map if you supplied an earlier copy. Use **Custom image** farther down for quality comparisons, crops, and optional exports.

To upload the notebook itself, download [`Image_Spatter_Demo.ipynb` from GitHub](https://github.com/Ahmetdoesreal/Image_Processing_Project/blob/main-candidate/Image_Spatter_Demo.ipynb), open [Colab](https://colab.research.google.com/), then choose **File → Upload notebook** and select the `.ipynb` file. The same setup and image upload steps apply. **File → Save a copy in Drive** keeps an editable copy in your Google Drive. [Google Colab FAQ](https://research.google.com/colaboratory/faq.html?hl=en)

Files uploaded during analysis go to the Google-hosted runtime. Download any outputs you want to keep through the **Files** sidebar before the runtime expires. For analysis on your own computer, use `./run.sh --notebook` and set `review_image_path` to a local file. [Colab file uploads and downloads](https://colab.research.google.com/notebooks/io.ipynb)
