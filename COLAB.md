# Run Image Spatter in Google Colab

[Open the Image Spatter notebook in Colab](https://colab.research.google.com/github/Ahmetdoesreal/Image_Processing_Project/blob/main-candidate/Image_Spatter_Demo.ipynb)

1. Click **Connect**, then run **Set up the notebook** with **Shift + Enter**. It downloads the shared Python engine and the teaching images. The default CPU runtime is enough.
2. In **Review your own photo**, set `upload_in_colab = True` and run the cell. Choose one photo from your computer. You can also upload it using the **Files** sidebar and paste its path, for example `/content/photo.jpg`, into `review_image_path`. Leave `upload_in_colab = False` when entering a path.
3. To try a bundled example, leave `review_image_path` empty and set `review_sample_id` to `"three-040"` for the shop photo or `"edited"` for the astronaut badge. For your own photo, an optional earlier copy can be uploaded through **Files** and set as `review_reference_path` if it has the same dimensions and framing.
4. Run **Automatic findings**. It marks matching areas and local changes in grain, displays any recognized editing notes, and shows a difference map if you supplied an earlier copy. Use **Custom image** farther down for quality comparisons, crops, and optional exports.

To test another GitHub branch, such as one under review, set `colab_branch` at the top of **Set up the notebook** before the first run. If the runtime has already fetched a branch, choose **Runtime → Disconnect and delete runtime**, then run setup again.

To upload the notebook itself, download [`Image_Spatter_Demo.ipynb` from GitHub](https://github.com/Ahmetdoesreal/Image_Processing_Project/blob/main-candidate/Image_Spatter_Demo.ipynb), open [Colab](https://colab.research.google.com/), then choose **File → Upload notebook** and select the `.ipynb` file. The same setup and image upload steps apply. **File → Save a copy in Drive** keeps an editable copy in your Google Drive. [Google Colab FAQ](https://research.google.com/colaboratory/faq.html?hl=en)

Files uploaded during analysis go to the Google-hosted runtime. Download any outputs you want to keep through the **Files** sidebar before the runtime expires. For analysis on your own computer, use `./run.sh --notebook` and set `review_image_path` to a local file. [Colab file uploads and downloads](https://colab.research.google.com/notebooks/io.ipynb)
